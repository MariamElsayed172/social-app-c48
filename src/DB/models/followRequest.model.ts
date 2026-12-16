import { InferSchemaType, model, Schema } from "mongoose";

const followRequestSchema = new Schema(
    {
        requester:{
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        recipient:{
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        status:{
            type: String,
            enum: ["pending", "accepted", "rejected"],
            default: "pending"
        }
    },{
        timestamps: true
    }
)

followRequestSchema.index(
    {requester:1, recipient: 1},
    { unique: true}
)

export type IFollowRequest = InferSchemaType<typeof followRequestSchema>

export const FollowRequestModel = model(
    "FollowRequest",
    followRequestSchema
)