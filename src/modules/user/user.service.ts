import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { Types, isValidObjectId } from "mongoose";
import { env } from "../../config/env.js";
import { UserModel } from "../../DB/models/index.js";
import { AppError } from "../../utils/AppError.js";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { r2 } from "../../config/cloudflare.config.js";
import { FollowRequestModel } from "../../DB/models/followRequest.model.js";

interface SignUpInput {
  name?: string;
  email?: string;
  password?: string;
  bio?: string;
}

interface LoginInput {
  email?: string;
  password?: string;
}

const signToken = (id: string): string =>
  jwt.sign({ id }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });

export const signUp = async ({ name, email, password, bio }: SignUpInput) => {
  if (!name || !email || !password) {
    throw new AppError("name, email and password are required", 400);
  }
  if (password.length < 6) {
    throw new AppError("Password must be at least 6 characters", 400);
  }

  const exists = await UserModel.exists({ email: email.toLowerCase() });
  if (exists) throw new AppError("Email already registered", 409);

  const hashed = await bcrypt.hash(password, 10);
  const user = await UserModel.create({ name, email, password: hashed, bio });

  return { user, token: signToken(user.id) };
};

export const login = async ({ email, password }: LoginInput) => {
  if (!email || !password) throw new AppError("email and password are required", 400);

  const user = await UserModel.findOne({ email: email.toLowerCase() }).select("+password");
  const valid = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !valid) throw new AppError("Invalid email or password", 401);

  return { user, token: signToken(user.id) };
};

export const getProfile = async (userId: string) => {
  if (!isValidObjectId(userId)) throw new AppError("Invalid user id", 400);

  const user = await UserModel.findById(userId);
  if (!user) throw new AppError("User not found", 404);
  return user;
};

export const toggleFollow = async (currentUserId: string, targetId: string) => {
  if (!isValidObjectId(targetId)) throw new AppError("Invalid user id", 400);
  if (currentUserId === targetId) throw new AppError("You cannot follow yourself", 400);

  const target = await UserModel.exists({ _id: targetId });
  if (!target) throw new AppError("User not found", 404);

  const targetObjectId = new Types.ObjectId(targetId);
  const alreadyFollowing = await UserModel.exists({
    _id: currentUserId,
    following: targetObjectId,
  });

  await UserModel.updateOne(
    { _id: currentUserId },
    alreadyFollowing
      ? { $pull: { following: targetObjectId } }
      : { $addToSet: { following: targetObjectId } },
  );

  return { following: !alreadyFollowing };
};

interface UploadFile {
  buffer: Buffer,
  originalname: string,
  mimetype: string
}

export const uploadFile = async (file: UploadFile) => {
  const fileKey = `${randomUUID()}-${file.originalname}`

  const command = new PutObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: fileKey,
    Body: file.buffer,
    ContentType: file.mimetype
  })

  await r2.send(command)

  return {
    key: fileKey,
    url: `${env.R2_PUBLIC_URL}/${fileKey}`
  }
}

export const profilePic = async (file: UploadFile, userId: string) => {

  const extension = file.originalname.split(".").pop()

  const fileKey = `users/${randomUUID()}-${file.originalname}.${extension}`

  const command = new PutObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: fileKey,
    Body: file.buffer,
    ContentType: file.mimetype
  })

  await r2.send(command)

  await UserModel.findByIdAndUpdate(userId, {
    profilePicture: {
      key: fileKey,
      url: `${env.R2_PUBLIC_URL}/${fileKey}`
    }
  })

  return {
    key: fileKey,
    url: `${env.R2_PUBLIC_URL}/${fileKey}`
  }
}


export const deleteProfilePic = async (userId: string) => {
  const user = await UserModel.findById(userId)

  if (!user?.profilePicture?.key) {
    throw new AppError("profile picture not found", 404)
  }

  const fileKey = user.profilePicture.key
  const command = new DeleteObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: fileKey
  })

  await r2.send(command)

  user.profilePicture = undefined;
  await user.save()
}

export const searchUsers = async(currentUserId: string, search: string, page=1, limit=10)=>{
  if(!search || !search.trim()){
    throw new AppError("search query is required", 400)
  }

  const escapedSearch = search.trim().replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  )

  const filter = {
    _id:{$ne: new Types.ObjectId(currentUserId)},
    name:{
      $regex: escapedSearch,
      $options: "i"
    }
  }

  const skip = (page - 1)*limit

  const [users, total]= await Promise.all([
    UserModel.find(filter)
    .select("name")
    .skip(skip)
    .limit(limit)
    .lean(),

    UserModel.countDocuments(filter)
  ])

  return{
    users,
    pagination:{
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  }


}


export const getUserSuggestions = async(
  currentUserId: string,
  page=1,
  limit=10
)=>{
  const currentUser = await UserModel.findById(currentUserId)
  .select("following")
  .lean()

  if(!currentUser){
    throw new AppError("user not found", 404)
  }

  const excludedUsers = [
    new Types.ObjectId(currentUserId),
    ...currentUser.following
  ]

  const filter = {
    _id:{$nin: excludedUsers}
  }

  const skip = (page - 1)*limit

  const [users, total] = await Promise.all([
    UserModel.find(filter)
    .select("name profilePicture")
    .skip(skip)
    .limit(limit)
    .lean(),

    UserModel.countDocuments(filter)
  ])

  return{
    users,
    pagination:{
      total,
      page,
      limit,
      totalPages: Math.ceil(total/limit)
    }
  }
  
}

export const updatePrivacySettings = async(
  currentUserId: string,
  isPrivate: boolean
)=>{
  if(typeof isPrivate !== "boolean"){
    throw new AppError("isPrivate must be boolean", 400)
  }

  const user = await UserModel.findByIdAndUpdate(
    currentUserId,
    {
      $set:{isPrivate}
    },
    {
      new:true,
      runValidators: true
    }
  ).select("name isPrivate")

  if(!user){
    throw new AppError("user not found", 404)
  }

  return user
}


export const canViewProfile = async(
  currentUserId: string,
  profileOwnerId: string
)=>{
  if(currentUserId === profileOwnerId){
    return true
  }

  const profileOwner = await UserModel.findById(profileOwnerId).select("isPrivate")
  if(!profileOwner){
    throw new AppError("user not found", 404)
  }

  if(!profileOwner.isPrivate){
    return true
  }

  const isFollowing = await UserModel.exists({
    _id: currentUserId,
    following: profileOwnerId
  })

  return isFollowing
}


export const followUser = async(
  currentUserId: string,
  targetUserId: string
)=>{
  if(!Types.ObjectId.isValid(targetUserId)){
    throw new AppError("Invalid user Id",400)
  }

  if(currentUserId === targetUserId){
    throw new AppError("you cannot follow yourself", 400)
  }

  const targetUser = await UserModel.findById(targetUserId).select("isPrivate")

  if(!targetUser){
    throw new AppError("user not found", 404)
  }

  const alreadyFollowing = await UserModel.exists({
    _id: currentUserId,
    following: targetUserId
  })

  if(alreadyFollowing){
    throw new AppError("you already follow this user", 409)
  }

  if(targetUser.isPrivate){
    const request = await FollowRequestModel.findOneAndUpdate(
      {
        requester: currentUserId,
        recipient: targetUserId
      },{
        $set:{status: "pending"},
        $setOnInsert:{
          requester: currentUserId,
          recipient: targetUserId
        }
      },{
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      }
    )

    return {
      status: "pending",
      request
    }
  }

  await UserModel.updateOne(
    {_id: currentUserId},
    {
      $addToSet:{
        following: targetUserId
      }
    }
  )

  return{
    status: "following",
    userId: targetUserId
  }
}

export const unfollowUser = async(
  currentUserId: string,
  targetUserId: string
)=>{
  if(!Types.ObjectId.isValid(targetUserId)){
    throw new AppError("Invalid user Id",400)
  }

  if(currentUserId === targetUserId){
    throw new AppError("you cannot unfollow yourself", 400)
  }

  const targetUser = await UserModel.findById(targetUserId).select("isPrivate")

  if(!targetUser){
    throw new AppError("user not found", 404)
  }

  await Promise.all([
    UserModel.updateOne(
      {
        _id:currentUserId
      },{
        $pull:{
          following: targetUserId
        }
      }
    ),
    FollowRequestModel.deleteOne({
      requester:currentUserId,
      recipient: targetUserId,
      status: "pending"
    })
  ])
  
  return{userId: targetUserId}

  
}


export const respondToFollowRequest = async(
  currentUserId: string,
  requestId: string,
  action: "accept" | "reject"
)=>{
  if(!Types.ObjectId.isValid(requestId)){
    throw new AppError("Invalid request Id",400)
  }

  const request = await FollowRequestModel.findOne({
    _id:requestId,
    recipient: currentUserId,
    status: "pending"
  })

  if(!request){
    throw new AppError("request not found",404)
  }

  if(action === "accept"){
    await UserModel.updateOne(
      {
        _id:currentUserId
      },{
        $addToSet:{
          following: request.requester
        }
      }
    )

    request.status = "accepted"
  }else{
    request.status = "rejected"
  }

  await request.save()

  return{request}
}