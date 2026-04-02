export type MBTIType = 'ISTJ' | 'ISFJ' | 'INFJ' | 'INTJ' | 'ISTP' | 'ISFP' | 'INFP' | 'INTP' | 'ESTP' | 'ESFP' | 'ENFP' | 'ENTP' | 'ESTJ' | 'ESFJ' | 'ENFJ' | 'ENTJ';

export interface Question {
  id: number;
  text: string;
  options: {
    text: string;
    value: 'A' | 'B';
    dimension: 'EI' | 'SN' | 'TF' | 'JP';
    score: 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P';
  }[];
}

export interface PersonalityDetail {
  type: MBTIType;
  title: string;
  description: string;
  strengths: string[];
  careers: string[];
  interpersonalAdvice: string;
  workAdvice: string;
  familyAdvice: string;
}
