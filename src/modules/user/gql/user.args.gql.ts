import { GraphQLNonNull, GraphQLString } from "graphql";


export const loginArgs = {
    email: {type: new GraphQLNonNull(GraphQLString)},
    password:{type: new GraphQLNonNull(GraphQLString)}
}