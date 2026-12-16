import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as postService from "./post.service.js";
import { uploadImage } from "../../middleware/upload.middleware.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  uploadImage.single("Image"),
  async(req,res)=>{
    const post = await postService.createPost(req.user!.id, req.body.content, req.file)
    res.status(201).json({post})
  }
)

router.delete(
  "/:id",
  async(req,res)=>{
    await postService.deletePost(req.user!.id, req.params.id)
    res.status(200).json({
      message: "post delete successfully"
    })
  }
)
router.get(
  "/feed",
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const result = await postService.getFeed(req.user!.id, page, limit);
    res.status(200).json(result);
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const post = await postService.getPostById(req.params.id);
    res.status(200).json({ post });
  }),
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const post = await postService.updatePost(req.user!.id, req.params.id, req.body.content);
    res.status(200).json({ post });
  }),
);

router.post(
  "/:id/like",
  asyncHandler(async (req, res) => {
    const result = await postService.toggleLike(req.user!.id, req.params.id);
    res.status(200).json(result);
  })
);

router.post(
  "/:id/comments",
  asyncHandler(async (req, res) => {
    const comment = await postService.addComment(req.user!.id, req.params.id, req.body.text);
    res.status(201).json({ comment });
  }),
);

export default router;
