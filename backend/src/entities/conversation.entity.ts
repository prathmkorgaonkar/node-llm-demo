
import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn, } from "typeorm";
import { User } from "./user.entity.js";
import { Message } from "./message.entity.js";

@Entity("conversations")
export class Conversation {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({
        type: "varchar",
        length: 200,
        default: "New Chat",
    })
    title!: string;

    @ManyToOne(() => User, (user) => user.conversations, {
        nullable: true,
        onDelete: "CASCADE",
    })
    user!: User | null;

    @OneToMany(() => Message, (message) => message.conversation)
    messages!: Message[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
