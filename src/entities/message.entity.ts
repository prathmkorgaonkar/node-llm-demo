import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn, type Relation } from "typeorm";
import { Conversation } from "./conversation.entity.js";

@Entity("messages")
export class Message {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ type: "varchar", length: 20 })
    role!: "user" | "assistant";

    @Column({ type: "text" })
    content!: string;

    @ManyToOne(() => Conversation, (conversation) => conversation.messages, { onDelete: "CASCADE" })
    @JoinColumn({ name: "conversation_id" })
    conversation!: Relation<Conversation>;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}