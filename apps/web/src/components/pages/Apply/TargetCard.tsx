import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { APPLICATION_FORM_CONFIG, RECRUITMENT_INFO } from "@/lib/constants";

const itemClass =
  "relative pl-4 text-sm sm:text-[15px] font-medium text-[#333D4B] leading-relaxed before:absolute before:left-0 before:top-[9px] before:h-1 before:w-1 before:rounded-full before:bg-[#8B95A1]";

const EligibilityList = ({ items }: { items: readonly string[] }) => (
  <ul className="space-y-2">
    {items.map((item) => (
      <li key={item} className={itemClass}>
        {item}
      </li>
    ))}
  </ul>
);

// 모집 대상: 공통 지원 자격과 YB·OB별 지원 자격을 나눠 보여 준다.
export const TargetCard = () => {
  const { eligibility, applicationTypes } = APPLICATION_FORM_CONFIG;
  const generation = RECRUITMENT_INFO.generation;

  return (
    <Card className="relative rounded-2xl border border-[#E8EBED] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
      <CardHeader className="pb-5">
        <CardTitle className="text-lg sm:text-xl font-bold text-[#191F28]">{APPLICATION_FORM_CONFIG.sections.target}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="p-5 rounded-2xl bg-[#F9FAFB] border border-[#F2F4F6]">
          <p className="text-xs sm:text-sm font-semibold text-[#8B95A1] mb-2.5">공통 지원 자격</p>
          <EligibilityList items={eligibility.common} />
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <div className="p-5 rounded-2xl bg-[#F2F4F6]">
            <div className="flex items-center gap-2.5 mb-3">
              <Badge className="bg-[#3182F6] text-white text-xs font-semibold px-2 py-0.5 hover:bg-[#3182F6]">YB</Badge>
              <span className="text-sm sm:text-base font-bold text-[#191F28]">{applicationTypes.yb.label(generation)}</span>
            </div>
            <EligibilityList items={eligibility.yb} />
          </div>
          <div className="p-5 rounded-2xl bg-[#F2F4F6]">
            <div className="flex items-center gap-2.5 mb-3">
              <Badge className="bg-[#F04452] text-white text-xs font-semibold px-2 py-0.5 hover:bg-[#F04452]">OB</Badge>
              <span className="text-sm sm:text-base font-bold text-[#191F28]">{applicationTypes.ob.label(generation)}</span>
            </div>
            <EligibilityList items={eligibility.ob} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
