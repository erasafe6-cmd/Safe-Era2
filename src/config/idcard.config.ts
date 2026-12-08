export type IdCardMembershipLevel =
  | 'Safety Learner'
  | 'Certified Professional'
  | 'Safety Expert';

export const IDCARD_FRONT_CONFIG = {
  size: { width: '9cm', height: '6cm' },
  background: '/assets/aistudio/___________33de56b4.png',
  fields: {
    photo: {
      left: '0.470cm',
      top: '1.948cm',
      width: '1.716cm',
      height: '3.000cm',
      radius: '0.24cm',
    },
    member_name: {
      centerX: '4.126cm',
      centerY: '3.052cm',
      left: '2.726cm',
      top: '2.852cm',
      width: '2.80cm',
      height: '0.40cm',
      size: '7.5pt',
      minSize: '4.2pt',
      weight: 700,
      color: '#0B2D28',
      align: 'center' as const,
      maxLines: 1,
    },
    membership_level: {
      right: '0.50cm',
      top: '3.56cm',
      maxWidth: '2.60cm',
      maxHeight: '0.62cm',
      size: '5.2pt',
      weight: 700,
      paddingX: '0.18cm',
      paddingY: '0.07cm',
      radius: '0.10cm',
    },
    member_id: {
      left: '4.15cm',
      midY: '3.698cm',
      size: '5.5pt',
      weight: 600,
      color: '#0B2D28',
    },
    member_since: {
      left: '4.15cm',
      midY: '4.135cm',
      size: '5.5pt',
      weight: 600,
      color: '#0B2D28',
    },
    status: {
      left: '4.15cm',
      midY: '4.578cm',
      maskLeft: '4.10cm',
      maskTop: '4.44cm',
      maskWidth: '0.68cm',
      maskHeight: '0.28cm',
      maskColor: '#F9F4ED',
      size: '5.5pt',
      weight: 700,
      activeColor: '#0A7A3A',
      inactiveColor: '#DC2626',
      suspendedColor: '#EA580C',
    },
  },
} as const;
