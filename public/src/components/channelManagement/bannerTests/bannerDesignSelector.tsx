import { MenuItem, Select, SelectChangeEvent } from '@mui/material';
import React, { useEffect } from 'react';
import { BannerUi } from '../../../models/banner';
import { BannerDesign, isNewsletterBannerDesign } from '../../../models/bannerDesign';

interface BannerDesignSelectorProps {
  designName: string;
  onUiChange: (updatedUi: BannerUi) => void;
  editMode: boolean;
  designs: BannerDesign[];
  onValidationChange: (isValid: boolean) => void;
  isNewsletterBanner?: boolean;
}

const BannerDesignSelector: React.FC<BannerDesignSelectorProps> = ({
  designName,
  onUiChange,
  editMode,
  designs,
  onValidationChange,
  isNewsletterBanner,
}: BannerDesignSelectorProps) => {
  const filteredDesigns = designs.filter(
    (design) => isNewsletterBannerDesign(design) === !!isNewsletterBanner,
  );

  const isValid = filteredDesigns.some((design) => design.name === designName);

  const onChange = (event: SelectChangeEvent): void => {
    const designName = event.target.value;
    onUiChange({ designName });
  };

  useEffect(() => {
    onValidationChange(isValid);
  }, [isValid, onValidationChange]);

  return (
    <Select
      value={designName}
      onChange={onChange}
      disabled={!editMode}
      error={!isValid}
      name="banner-design-selector"
    >
      {filteredDesigns.map((design) => (
        <MenuItem value={design.name} key={design.name}>
          {design.name}
        </MenuItem>
      ))}
    </Select>
  );
};

export default BannerDesignSelector;
