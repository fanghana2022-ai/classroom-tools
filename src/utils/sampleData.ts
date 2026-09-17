import { Student } from '../types';

export interface SamplePreset {
  id: string;
  name: string;
  description: string;
  students: Student[];
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'class-standard',
    name: '三年二班 (28人)',
    description: '標準班級名單，含座號與姓名',
    students: [
      { id: 'sample-1', seatNumber: '01', name: '王小明' },
      { id: 'sample-2', seatNumber: '02', name: '陳美玲' },
      { id: 'sample-3', seatNumber: '03', name: '林志豪' },
      { id: 'sample-4', seatNumber: '04', name: '張宇軒' },
      { id: 'sample-5', seatNumber: '05', name: '黃詩涵' },
      { id: 'sample-6', seatNumber: '06', name: '吳承恩' },
      { id: 'sample-7', seatNumber: '07', name: '蔡佳穎' },
      { id: 'sample-8', seatNumber: '08', name: '劉冠廷' },
      { id: 'sample-9', seatNumber: '09', name: '楊心怡' },
      { id: 'sample-10', seatNumber: '10', name: '許家瑋' },
      { id: 'sample-11', seatNumber: '11', name: '鄭雅婷' },
      { id: 'sample-12', seatNumber: '12', name: '謝宗翰' },
      { id: 'sample-13', seatNumber: '13', name: '郭子揚' },
      { id: 'sample-14', seatNumber: '14', name: '邱品萱' },
      { id: 'sample-15', seatNumber: '15', name: '曾柏翰' },
      { id: 'sample-16', seatNumber: '16', name: '廖若嵐' },
      { id: 'sample-17', seatNumber: '17', name: '賴宣佑' },
      { id: 'sample-18', seatNumber: '18', name: '徐若瑄' },
      { id: 'sample-19', seatNumber: '19', name: '周子瑜' },
      { id: 'sample-20', seatNumber: '20', name: '葉承翰' },
      { id: 'sample-21', seatNumber: '21', name: '蘇俊傑' },
      { id: 'sample-22', seatNumber: '22', name: '莊凱勛' },
      { id: 'sample-23', seatNumber: '23', name: '江品嫻' },
      { id: 'sample-24', seatNumber: '24', name: '何彥廷' },
      { id: 'sample-25', seatNumber: '25', name: '羅子晴' },
      { id: 'sample-26', seatNumber: '26', name: '高偉倫' },
      { id: 'sample-27', seatNumber: '27', name: '潘宥廷' },
      { id: 'sample-28', seatNumber: '28', name: '簡語柔' },
    ],
  },
  {
    id: 'class-small',
    name: '英語分組工作坊 (15人)',
    description: '中小型討論課名單',
    students: [
      { id: 'sample-s1', seatNumber: '01', name: 'Alex 王' },
      { id: 'sample-s2', seatNumber: '02', name: 'Bella 李' },
      { id: 'sample-s3', seatNumber: '03', name: 'Chris 陳' },
      { id: 'sample-s4', seatNumber: '04', name: 'Diana 趙' },
      { id: 'sample-s5', seatNumber: '05', name: 'Eric 林' },
      { id: 'sample-s6', seatNumber: '06', name: 'Fiona 孫' },
      { id: 'sample-s7', seatNumber: '07', name: 'George 吳' },
      { id: 'sample-s8', seatNumber: '08', name: 'Hannah 鄭' },
      { id: 'sample-s9', seatNumber: '09', name: 'Ian 馮' },
      { id: 'sample-s10', seatNumber: '10', name: 'Joyce 郭' },
      { id: 'sample-s11', seatNumber: '11', name: 'Kevin 謝' },
      { id: 'sample-s12', seatNumber: '12', name: 'Lucy 廖' },
      { id: 'sample-s13', seatNumber: '13', name: 'Mark 曾' },
      { id: 'sample-s14', seatNumber: '14', name: 'Nina 洪' },
      { id: 'sample-s15', seatNumber: '15', name: 'Oscar 彭' },
    ],
  },
];
