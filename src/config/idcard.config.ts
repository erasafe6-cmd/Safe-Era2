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

export const IDCARD_BACK_CONFIG = {
  size: { width: '9cm', height: '6cm' },
  background: '/assets/aistudio/____________60fc131d.png',
  fields: {
    qr: {
      centerX: '2.985cm',
      top: '1.78cm',
      size: '1.46cm',
    },
    verify_member_id: {
      left: '3.67cm',
      midY: '3.595cm',
      size: '4.6pt',
      weight: 600,
      color: '#0B2D28',
    },
    member_id: {
      left: '6.91cm',
      midY: '1.998cm',
      size: '5.5pt',
      weight: 600,
      color: '#0B2D28',
    },
    membership_level: {
      left: '6.91cm',
      midY: '2.438cm',
      size: '4.3pt',
      weight: 700,
      paddingX: '0.12cm',
      paddingY: '0.04cm',
      radius: '0.08cm',
      maxWidth: '1.92cm',
    },
    issue_date: {
      left: '6.91cm',
      midY: '2.883cm',
      size: '5.2pt',
      weight: 600,
      color: '#0B2D28',
    },
    status: {
      left: '6.91cm',
      midY: '3.305cm',
      maskLeft: '6.86cm',
      maskTop: '3.13cm',
      maskWidth: '0.62cm',
      maskHeight: '0.28cm',
      maskColor: '#F8F3EB',
      size: '5.5pt',
      weight: 700,
      activeColor: '#0A7A3A',
      inactiveColor: '#DC2626',
      suspendedColor: '#EA580C',
    },
  },
} as const;

