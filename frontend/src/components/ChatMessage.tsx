import styles from './ChatMessage.module.css'

interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
}

interface ChatMessageProps {
  message: Message
}

export default function ChatMessage({ message }: ChatMessageProps) {
  return (
    <div className={`${styles.message} ${styles[message.type]}`}>
      <div className={styles.bubble}>
        {message.content}
      </div>
    </div>
  )
}
