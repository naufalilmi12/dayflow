import React from 'react';
import {
  Briefcase,
  Code2,
  GraduationCap,
  HeartPulse,
  Languages,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';
import { GoalCategory } from '../../types/productivity';
import { getCategoryStyle } from '../../utils/categoryTheme';

export const GoalCategoryIcon: React.FC<{
  category: GoalCategory;
  size?: 'sm' | 'md' | 'lg';
}> = ({ category, size = 'md' }) => {
  const catStyle = getCategoryStyle(category);

  const IconComponent = (() => {
    switch (category) {
      case 'Personal Development':
        return Sparkles;
      case 'Education':
        return GraduationCap;
      case 'Career':
        return Briefcase;
      case 'Programming':
        return Code2;
      case 'Finance':
        return Wallet;
      case 'Health & Fitness':
        return HeartPulse;
      case 'Language Learning':
        return Languages;
      case 'Other':
      default:
        return Target;
    }
  })();

  const boxClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
        ? 'w-12 h-12 rounded-2xl'
        : 'w-10 h-10 rounded-xl';

  const iconClass =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <div
      className={`${boxClass} ${catStyle.blockBgClass} border ${catStyle.blockBorderClass} flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <IconComponent className={`${iconClass} ${catStyle.textClass}`} />
    </div>
  );
};
