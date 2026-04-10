export interface DiaryEntry {
  _id?: string; // MongoDB id
  title: string;
  content: string;
  mood: "happy" | "sad" | "neutral" | "excited" | "tired";
  createdAt: Date;
  userId: string;
}

export interface User {
  _id: string;       // MongoDB id
  name: string;
  email: string;
}