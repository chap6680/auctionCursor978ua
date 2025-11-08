import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import EmailProvider from "next-auth/providers/email";
import { supabase } from "./supabase";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    EmailProvider({
      server: process.env.EMAIL_SERVER,
      from: process.env.EMAIL_FROM,
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (user.email) {
        // Check if user exists in our users table
        const { data: existingUser } = await supabase
          .from("users")
          .select("id")
          .eq("email", user.email)
          .single();

        if (!existingUser && user.id) {
          // Create user record in our users table
          await supabase.from("users").insert({
            id: user.id,
            email: user.email,
            name: user.name,
            avatar_url: user.image,
            role: "user",
          });
        }
      }
      return true;
    },
    async session({ session, token }) {
      if (session.user?.email) {
        const { data: userData } = await supabase
          .from("users")
          .select("*")
          .eq("email", session.user.email)
          .single();

        if (userData) {
          session.user.id = userData.id;
          session.user.role = userData.role;
        }
      }
      return session;
    },
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
  },
  pages: {
    signIn: "/auth/signin",
    signOut: "/auth/signout",
  },
  session: {
    strategy: "jwt",
  },
};

