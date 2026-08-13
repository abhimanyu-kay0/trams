import crypto from "crypto";
import bcrypt from "bcrypt";

import {
    createUser,
    getUserByEmail,
} from "../repositories/userRepository.js";

import { publishUserCreated } from "../events/publisher.js";

export const registerUser = async ({ name, email, password }) => {
    const existingUser = await getUserByEmail(email);

    if (existingUser) {
        const error = new Error("Email already registered");
        error.statusCode = 409;
        throw error;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = {
        id: crypto.randomUUID(),
        name,
        email,
        passwordHash,
        createdAt: new Date().toISOString(),
    };

    const createdUser = await createUser(user);

    const eventUser = {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        createdAt: createdUser.createdAt,
    };

    publishUserCreated(eventUser);

    return {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        createdAt: createdUser.createdAt,
    };
};