import { GraphQLBoolean, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import * as userResolver from "./user.resolver.js"


export const UserType: GraphQLObjectType = new GraphQLObjectType({
    name: "User",
    fields:()=>({
        id: {type: new GraphQLNonNull(GraphQLID), resolve: userResolver.id },
        name: {type: new GraphQLNonNull(GraphQLString)},
        email: {type: new GraphQLNonNull(GraphQLString)},
        bio: {type: GraphQLString},
        isPrivate: {type: GraphQLBoolean},
        profilePicture: {type: GraphQLString},
        following: {type: new GraphQLList(UserType), resolve: userResolver.following}
    })
})

export const AuthPayloadType = new GraphQLObjectType({
    name: "AuthPayload",
    fields:{
        token: {type: new GraphQLNonNull(GraphQLString)},
        user:{type: new GraphQLNonNull(UserType)}
    }
})