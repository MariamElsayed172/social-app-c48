import { Router, type Request, type Response } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { upload, uploadImage } from "../../middleware/upload.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as userService from "./user.service.js";
import { responseFormatter } from "../../middleware/response.middleware.js";

const router = Router();

router.post(
  "/signup",
  responseFormatter(async (req: Request, res: Response) => {
    const result = await userService.signUp(req.body);
    return {message:"User created successfully", data:result, statusCode:201}
  }),
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const result = await userService.login(req.body);
    res.status(200).json(result);
  }),
);


router.get("/search",
  authenticate,
  responseFormatter(async (req:Request, res: Response)=>{
    const result = await userService.searchUsers(
      req.user!.id,
      String(req.query.name),
      Number(req.query.page),
      Number(req.query.limit)
    )
    return{
      message:"users fetched successfully",
      data: result,
      statusCode: 200
    }
  })
)

router.get("/suggestions",
  authenticate,
  responseFormatter(async (req:Request, res: Response)=>{
    const result = await userService.getUserSuggestions(
      req.user!.id,
      Number(req.query.page),
      Number(req.query.limit)
    )
    return{
      message:"user suggestions fetched successfully",
      data: result,
      statusCode: 200
    }
  })
)

router.patch("/updatePrivacy",
  authenticate,
  responseFormatter(async (req:Request, res: Response)=>{
    const result = await userService.updatePrivacySettings(
      req.user!.id,
      req.body.isPrivate
    )
    return{
      message:"private settings updated successfully",
      data: result,
      statusCode: 200
    }
  })
)


router.get("/canView/:id",
  authenticate,
  responseFormatter(async (req:Request, res: Response)=>{
    const result = await userService.canViewProfile(
      req.user!.id,
      req.params.id
    )
    return{
      message:"done",
      data: result,
      statusCode: 200
    }
  })
)

router.post("/follow/:id",
  authenticate,
  responseFormatter(async (req:Request, res: Response)=>{
    const result = await userService.followUser(
      req.user!.id,
      req.params.id
    )
    return{
      message:result.status === "pending"
      ? "follow request sent successfully"
      :"user followed successfully",
      data: result,
      statusCode: 200
    }
  })
)

router.delete("/unfollow/:id",
  authenticate,
  responseFormatter(async (req:Request, res: Response)=>{
    const result = await userService.unfollowUser(
      req.user!.id,
      req.params.id
    )
    return{
      message:"user unfollowed",
      data: result,
      statusCode: 200
    }
  })
)

router.patch("/response-to-follow/:id",
  authenticate,
  responseFormatter(async (req:Request, res: Response)=>{
    const result = await userService.respondToFollowRequest(
      req.user!.id,
      req.params.id,
      req.body.action
    )
    return{
      message:req.body.action === "accept"
      ?"follow request accepted successfully"
      :"follow request rejected successfully",
      data: result,
      statusCode: 200
    }
  })
)







router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await userService.getProfile(req.user!.id);
    res.status(200).json({ user });
  }),
);

router.get(
  "/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await userService.getProfile(req.params.id);
    res.status(200).json({ user });
  }),
);

router.post(
  "/:id/follow",
  authenticate,
  asyncHandler(async (req, res) => {
    const result = await userService.toggleFollow(req.user!.id, req.params.id);
    res.status(200).json(result);
  }),
);

router.post(
  "/upload",
  upload.single("file"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a file"
      })
    }
    const result = await userService.uploadFile(req.file)

    return res.status(200).json({
      message: "file uploaded successfully",
      data: result
    })
  }
)

router.patch(
  "/profilePic",
  authenticate,
  uploadImage.single("Image"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a file"
      })
    }

    const result = await userService.profilePic(req.file, req.user!.id)

    return res.status(200).json({
      message: "image uploaded successfully",
      data: result
    })
  }
)

router.delete(
  "/delete-profile-pic",
  authenticate,
  async (req, res) => {
    await userService.deleteProfilePic(req.user!.id)

    return res.status(200).json({
      message: "profile picture deleted successfully"
    })
  }
)





export default router;
