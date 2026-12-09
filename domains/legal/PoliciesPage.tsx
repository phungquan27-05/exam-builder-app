import { FileText, ShieldCheck, UserRoundX } from 'lucide-react-native';
import { useState } from 'react';
import { Linking } from 'react-native';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Notice, Row, Rows } from '@/components/common/Surface';
import { openSite } from '@/lib/web';

// Use the canonical pages listed in exam-builder-fe/components/site/policyLinks.ts.
const policies = [
  { path: '/terms', title: 'Điều khoản sử dụng', icon: FileText },
  { path: '/privacy', title: 'Chính sách bảo mật', icon: ShieldCheck },
  { path: '/chinh-sach/gia', title: 'Chính sách giá' },
  { path: '/chinh-sach/thanh-toan', title: 'Chính sách thanh toán' },
  { path: '/chinh-sach/cung-cap-dich-vu', title: 'Phương thức cung cấp dịch vụ' },
  { path: '/chinh-sach/dieu-kien', title: 'Điều kiện và hạn chế cung cấp dịch vụ' },
  { path: '/chinh-sach/cham-dut-va-hoan-tien', title: 'Chấm dứt dịch vụ và hoàn tiền' },
  { path: '/chinh-sach/quyen-nghia-vu', title: 'Quyền và nghĩa vụ của các bên' },
  { path: '/chinh-sach/khieu-nai', title: 'Tiếp nhận và giải quyết khiếu nại' },
  { path: '/chinh-sach/ho-tro', title: 'Liên hệ hỗ trợ trực tuyến' },
  { path: '/chinh-sach/moi-dong-nghiep', title: 'Thể lệ chương trình Mời đồng nghiệp' },
  { path: '/chinh-sach/khong-ap-dung', title: 'Thông báo các chính sách không áp dụng' },
] as const;

const supportEmail = 'lienhe@soandethi.com';

export function PoliciesPage() {
  const [error, setError] = useState('');

  return <Screen detail>
    <BackButton label="Quay lại" />
    <PageTitle title="Điều khoản và chính sách" />
    {error ? <Notice error>{error}</Notice> : null}
    <Rows>
      {policies.map((policy) => <Row key={policy.path} title={policy.title} icon={'icon' in policy ? policy.icon : undefined}
        onPress={() => {
          setError('');
          void openSite(policy.path).catch(() => setError('Chưa mở được trang chính sách. Hãy thử lại.'));
        }} />)}
      <Row icon={UserRoundX} title="Yêu cầu xoá tài khoản" description={`Gửi yêu cầu từ email đăng ký đến ${supportEmail}`} last
        onPress={() => {
          setError('');
          void Linking.openURL(`mailto:${supportEmail}?subject=${encodeURIComponent('Yêu cầu xoá tài khoản Soạn Đề Thi')}`)
            .catch(() => setError(`Chưa mở được ứng dụng email. Gửi yêu cầu đến ${supportEmail} từ email đăng ký.`));
        }} />
    </Rows>
  </Screen>;
}
