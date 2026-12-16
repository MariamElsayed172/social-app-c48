import { InferSchemaType, Schema, model } from "mongoose";

const commentSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { timestamps: true },
);

const postSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    content: { type: String, required: true, trim: true, maxlength: 500 },
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    comments: [commentSchema],
    postPicture:{
      key:{type: String},
      url:{type: String}
    }
  },
  { timestamps: true },
);

export type IPost = InferSchemaType<typeof postSchema>;
export const PostModel = model("Post", postSchema);
