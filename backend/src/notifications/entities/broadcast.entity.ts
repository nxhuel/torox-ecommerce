import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Historial de notificaciones enviadas a todos los clientes desde el panel. */
@Entity('broadcasts')
export class Broadcast {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'varchar' })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'varchar', nullable: true })
  link: string | null;

  /** Clientes que la recibieron dentro del sistema. */
  @Column({ type: 'int', default: 0 })
  notified: number;

  /** true si se eligió "Sistema y mail". */
  @Column({ type: 'boolean', default: false, name: 'send_email' })
  sendEmail: boolean;

  @Column({ type: 'int', default: 0, name: 'email_sent' })
  emailSent: number;

  @Column({ type: 'int', default: 0, name: 'email_failed' })
  emailFailed: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
