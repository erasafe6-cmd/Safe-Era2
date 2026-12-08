export type IdCardMembershipLevel =
  | 'Safety Learner'
  | 'Certified Professional'
  | 'Safety Expert';

export const IDCARD_FRONT_CONFIG = {
  size: { width: '9cm', height: '6cm' },
  background: '/assets/aistudio/___________33de56b4.png',
  fields: {
    photo: {
      left: '0.60cm',
      top: '1.25cm',
      width: '1.90cm',
      height: '2.20cm',
      radius: '0.16cm',
    },
    member_name: {
      centerX: '4.05cm',
      centerY: '2.73cm',
      left: '2.45cm',
      top: '2.505cm',
      width: '3.20cm',
      height: '0.45cm',
      size: '8pt',
      minSize: '4.5pt',
      weight: 700,
      color: '#0B2D28',
      align: 'center' as const,
      maxLines: 1,
    },
    membership_level: {
      left: '5.62cm',
      top: '3.89cm',
      size: '5.5pt',
      weight: 700,
      paddingX: '0.20cm',
      paddingY: '0.07cm',
      radius: '0.10cm',
    },
    member_id: {
      left: '1.48cm',
      top: '3.22cm',
      size: '4.2pt',
      weight: 400,
      color: '#0B2D28',
    },
    member_since: {
      left: '1.48cm',
      top: '3.38cm',
      size: '4.2pt',
      weight: 400,
      color: '#0B2D28',
    },
    status: {
      left: '1.48cm',
      top: '3.54cm',
      size: '4.2pt',
      weight: 600,
      activeColor: '#0B7A43',
      inactiveColor: '#B91C1C',
    },
  },
} as const;
