import { AuthPayloadType, UserType } from "./user.types.gql.js";
import * as resolver from "./user.resolver.js"
import * as args from "./user.args.gql.js"



export const userQueries = {
    me: {type: UserType, resolve: resolver.me }
}

export const userMutations = {
    login: {type: AuthPayloadType, args: args.loginArgs, resolve: resolver.login}
}