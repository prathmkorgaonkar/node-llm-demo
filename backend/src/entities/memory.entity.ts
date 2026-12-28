
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

import { Conversation } from "./conversation.entity.js";

@Entity("memories")
export class Memory {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ type: "text" })
    content!: string;

    @Column({
        type: "varchar",
        length: 20,
        default: "manual",
    })
    source!: "manual" | "automatic";

    @ManyToOne(() => Conversation, { onDelete: "CASCADE" })
    @JoinColumn({ name: "conversation_id" })
    conversation!: Conversation;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
