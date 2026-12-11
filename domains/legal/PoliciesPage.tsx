import {
  CircleAlert,
  CreditCard,
  FileText,
  Gift,
  Headphones,
  Info,
  Layers,
  RotateCcw,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  UserRoundX,
} from 'lucide-react-native';
import { useState } from 'react';
import { Linking } from 'react-native';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { MenuRow, Notice, PROFILE_SURFACE, SectionCard } from '@/components/common/Surface';
import { openSite } from '@/lib/web';

// Use the canonical pages listed in exam-builder-fe/components/site/policyLinks.ts.
const generalPolicies = [
  { path: '/terms', title: 'Điều khoản sử dụng', icon: FileText },
  { path: '/privacy', title: 'Chính sách bảo mật', icon: ShieldCheck },
  { path: '/chinh-sach/gia', title: 'Chính sách giá', icon: Tag },
  { path: '/chinh-sach/thanh-toan', title: 'Chính sách thanh toán', icon: CreditCard },
  { path: '/chinh-sach/cham-dut-va-hoan-tien', title: 'Hoàn tiền & chấm dứt', icon: RotateCcw },
] as const;

const servicePolicies = [
  { path: '/chinh-sach/cung-cap-dich-vu', title: 'Cung cấp dịch vụ', icon: Layers },
  { path: '/chinh-sach/dieu-kien', title: 'Điều kiện & hạn chế', icon: SlidersHorizontal },
  { path: '/chinh-sach/quyen-nghia-vu', title: 'Quyền và nghĩa vụ', icon: Scale },
  { path: '/chinh-sach/moi-dong-nghiep', title: 'Mời đồng nghiệp', icon: Gift },
  { path: '/chinh-sach/khong-ap-dung', title: 'Chính sách không áp dụng', icon: Info },
] as const;

const supportPolicies = [
  { path: '/chinh-sach/khieu-nai', title: 'Giải quyết khiếu nại', icon: CircleAlert },
  { path: '/chinh-sach/ho-tro', title: 'Hỗ trợ trực tuyến', icon: Headphones },
] as const;

const supportEmail = 'lienhe@soandethi.com';

export function PoliciesPage() {
  const [error, setError] = useState('');

  function openPolicy(path: `/${string}`) {
    setError('');
    void openSite(path).catch(() => setError('Chưa mở được trang chính sách. Hãy thử lại.'));
  }

  return (
    <Screen detail surfaceClassName={PROFILE_SURFACE} className="gap-4">
      <BackButton label="Quay lại" />
      <PageTitle title="Điều khoản và chính sách" />
      {error ? <Notice error>{error}</Notice> : null}

      <SectionCard title="Chính sách chung">
        {generalPolicies.map((policy, index) => (
          <MenuRow
            key={policy.path}
            icon={policy.icon}
            title={policy.title}
            last={index === generalPolicies.length - 1}
            onPress={() => openPolicy(policy.path)}
          />
        ))}
      </SectionCard>

      <SectionCard title="Dịch vụ & quyền lợi">
        {servicePolicies.map((policy, index) => (
          <MenuRow
            key={policy.path}
            icon={policy.icon}
            title={policy.title}
            last={index === servicePolicies.length - 1}
            onPress={() => openPolicy(policy.path)}
          />
        ))}
      </SectionCard>

      <SectionCard title="Hỗ trợ & tài khoản">
        {supportPolicies.map((policy) => (
          <MenuRow
            key={policy.path}
            icon={policy.icon}
            title={policy.title}
            onPress={() => openPolicy(policy.path)}
          />
        ))}
        <MenuRow
          icon={UserRoundX}
          title="Yêu cầu xoá tài khoản"
          destructive
          hideChevron
          last
          accessibilityHint={`Gửi yêu cầu từ email đăng ký đến ${supportEmail}`}
          onPress={() => {
            setError('');
            void Linking.openURL(`mailto:${supportEmail}?subject=${encodeURIComponent('Yêu cầu xoá tài khoản Soạn Đề Thi')}`)
              .catch(() => setError(`Chưa mở được ứng dụng email. Gửi yêu cầu đến ${supportEmail} từ email đăng ký.`));
          }}
        />
      </SectionCard>
    </Screen>
  );
}
