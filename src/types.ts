export type FontSize = 'small' | 'normal' | 'large' | 'xlarge';
export type ColorBlindMode = 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia';
export type ColorTheme = 'default' | 'sepia' | 'lightgreen';

export interface Comment {
  id: string;
  author: string;
  text: string;
  timestamp: string;
}

export interface Post {
  id: number;
  title: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  timestamp: string;
  comments: Comment[];
  likes: number;
  likedBy?: string[];
  createdBy?: string;
}

export interface AccessibilitySettings {
  fontSize: FontSize;
  highContrast: boolean;
  dyslexiaFont: boolean;
  colorBlindMode: ColorBlindMode;
  colorTheme: ColorTheme;
}
