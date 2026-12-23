import { GraphQLObjectType, GraphQLSchema, GraphQLString } from "graphql";
import { userMutations, userQueries } from "../user/gql/user.schema.gql.js";

export const schema = new GraphQLSchema({
    query: new GraphQLObjectType({
        name: "Query",
        fields:{...userQueries}
    }),
    mutation: new GraphQLObjectType({
        name: "Mutation",
        fields:{...userMutations}
    })
})