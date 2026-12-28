
import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn, } from "typeorm";
import { Conversation } from "./conversation.entity.js";

@Entity("users")
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({
        type: "varchar",
        length: 254,
        unique: true,
    })
    email!: string;

    @Column({
        type: "varchar",
        length: 255,
        select: false,
    })
    passwordHash!: string;

    @OneToMany(() => Conversation, (conversation) => conversation.user)
    conversations!: Conversation[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
