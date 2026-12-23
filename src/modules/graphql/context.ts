import { IncomingHttpHeaders } from "node:http"
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

export type GraphQLContext = {
    user?: {id: string}
}

export const buildContext = (headers: IncomingHttpHeaders): GraphQLContext=>{
    const header = headers.authorization
    if(!header?.startsWith("Bearer "))return {};

    try{
        const payload = jwt.verify(header.split(" ")[1], env.JWT_SECRET) as JwtPayload
        return {user: {id: payload.id as string}}
    }catch{
        return{}
    }
}

export const requireAuth = (context: GraphQLContext): string=>{
    if(!context.user) throw new AppError("authentication required", 401)
        return context.user.id
}