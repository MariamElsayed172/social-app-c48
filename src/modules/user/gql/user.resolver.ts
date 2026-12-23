import { UserModel } from "../../../DB/models/user.model.js"
import { GraphQLContext, requireAuth } from "../../graphql/context.js"
import * as userService from "../user.service.js"

export const id = (user: any) => String(user._id)

export const following = async (user: any) => {
    const owner = await UserModel.findById(String(user._id)).select("following")
    return UserModel.find({ _id: { $in: owner?.following ?? [] } })
}

export const me = (_:unknown, _args: unknown, context: GraphQLContext)=>{
    return userService.getProfile(requireAuth(context))
}

export const login = (_: unknown, args: {email: string, password: string})=>{
    return userService.login(args)
}