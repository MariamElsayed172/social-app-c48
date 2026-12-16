import { Types, isValidObjectId } from "mongoose";
import { PostModel, UserModel } from "../../DB/models/index.js";
import { AppError } from "../../utils/AppError.js";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../../config/env.js";
import { r2 } from "../../config/cloudflare.config.js";


const assertId = (id: string, label = "id") => {
  if (!isValidObjectId(id)) throw new AppError(`Invalid ${label}`, 400);
};

const findPostOrFail = async (postId: string) => {
  assertId(postId, "post id");
  const post = await PostModel.findById(postId);
  if (!post) throw new AppError("Post not found", 404);
  return post;
};


export const getFeed = async (userId: string, page = 1, limit = 10) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(50, Math.max(1, limit));

  const me = await UserModel.findById(userId).select("following");
  const authors = [new Types.ObjectId(userId), ...(me?.following ?? [])];

  const filter = { author: { $in: authors } };
  const [posts, total] = await Promise.all([
    PostModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate("author", "name email"),
    PostModel.countDocuments(filter),
  ]);

  return { posts, page: safePage, limit: safeLimit, total };
};

export const getPostById = async (postId: string) => {
  assertId(postId, "post id");
  const post = await PostModel.findById(postId)
    .populate("author", "name email")
    .populate("comments.author", "name");
  if (!post) throw new AppError("Post not found", 404);
  return post;
};

export const updatePost = async (userId: string, postId: string, content?: string) => {
  if (!content?.trim()) throw new AppError("content is required", 400);
  const post = await findPostOrFail(postId);
  if (post.author.toString() !== userId) throw new AppError("Not allowed", 403);

  post.content = content;
  await post.save();
  return post;
};


export const toggleLike = async (userId: string, postId: string) => {
  const post = await findPostOrFail(postId);
  const userObjectId = new Types.ObjectId(userId);
  const alreadyLiked = post.likes.some((id) => id.equals(userObjectId));

  await PostModel.updateOne(
    { _id: postId },
    alreadyLiked ? { $pull: { likes: userObjectId } } : { $addToSet: { likes: userObjectId } },
  );

  return {
    liked: !alreadyLiked,
    likesCount: post.likes.length + (alreadyLiked ? -1 : 1),
  };
};

export const addComment = async (userId: string, postId: string, text?: string) => {
  if (!text?.trim()) throw new AppError("text is required", 400);
  const post = await findPostOrFail(postId);

  post.comments.push({ author: new Types.ObjectId(userId), text });
  await post.save();
  return post.comments[post.comments.length - 1];
};

interface UploadFile {
  buffer: Buffer,
  originalname: string,
  mimetype: string
}

export const createPost = async (userId: string, content?: string, file?: UploadFile) => {

  if (!content?.trim()) {
    throw new AppError("content is required", 400)
  }

  if (file) {
    const extension = file.originalname.split(".").pop()

    const fileKey = `posts/${randomUUID()}-${file.originalname}.${extension}`

    const command = new PutObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: fileKey,
      Body: file.buffer,
      ContentType: file.mimetype
    })

    await r2.send(command)

    return PostModel.create({ author: userId, content, postPicture: { key: fileKey, url: `${env.R2_PUBLIC_URL}/${fileKey}` } })
  }

  return PostModel.create({ author: userId, content })
}


export const deletePost = async(userId: string, postId: string)=>{
  const post = await PostModel.findById(postId)

  if(!post){
    throw new AppError("post not found", 404)
  }

  if(post.author.toString() !== userId){
    throw new AppError("Not allowed", 403)
  }

  if(post.postPicture?.key){
    const fileKey = post.postPicture?.key

    const command = new DeleteObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: fileKey
    })

    await r2.send(command)
  }

  await post.deleteOne()
}