export interface Student {
  id: string;
  name: string;
  seatNumber?: string;
}

export interface DrawRecord {
  id: string;
  student: Student;
  timestamp: number;
}

export interface PickerConfig {
  allowRepeat: boolean;
  rollDuration: number; // in seconds, e.g. 2, 3, 4
  soundEnabled: boolean;
}

export type GroupingMode = 'byGroupCount' | 'byStudentCount';
export type RemainderStrategy = 'distribute' | 'newGroup';

export interface GroupingConfig {
  mode: GroupingMode;
  targetCount: number; // either number of groups or members per group
  remainderStrategy: RemainderStrategy;
  assignLeader: boolean;
}

export interface StudentGroup {
  id: string;
  name: string;
  colorTheme: string;
  members: Student[];
  leaderId?: string;
}
