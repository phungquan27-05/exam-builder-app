import { Check, GraduationCap, Presentation, X } from 'lucide-react-native';
import { Modal, View } from 'react-native';
import { Row, Rows } from '@/components/common/Surface';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROLE_LABEL, type AppRole } from '@/lib/auth/role';

export function RolePicker({ current, onSelect, onClose }: {
  current?: AppRole;
  onSelect: (role: AppRole) => void;
  onClose?: () => void;
}) {
  const { reducedMotion } = useNavigationPreferences();

  return (
    <Modal transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose ?? (() => {})}>
      <View className="flex-1 items-center justify-center bg-black/35 px-5">
        <View accessibilityViewIsModal className="w-full max-w-[420px] gap-4 rounded-2xl border border-border bg-background p-5">
          <View className="flex-row items-center gap-2">
            <Text variant="h2" className="flex-1">{current ? 'Đổi tư cách' : 'Bạn đăng nhập với tư cách nào?'}</Text>
            {onClose ? <Button variant="ghost" size="icon" className="-my-2 -mr-2 rounded-full"
              onPress={onClose} accessibilityLabel="Đóng hộp đổi tư cách">
              <Icon as={X} size={18} className="text-secondaryText" />
            </Button> : null}
          </View>
          <Rows>
            <Row icon={Presentation} title={ROLE_LABEL.teacher} description="Quản lý phòng thi và chấm bài"
              trailing={current === 'teacher' ? <Icon as={Check} size={16} className="text-accent-foreground" /> : undefined}
              onPress={() => onSelect('teacher')} />
            <Row icon={GraduationCap} title={ROLE_LABEL.student} description="Vào phòng thi và xem bài đã giao"
              trailing={current === 'student' ? <Icon as={Check} size={16} className="text-accent-foreground" /> : undefined}
              onPress={() => onSelect('student')} last />
          </Rows>
        </View>
      </View>
    </Modal>
  );
}
