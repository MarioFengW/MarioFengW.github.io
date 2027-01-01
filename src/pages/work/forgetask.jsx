import React from 'react';
import CasePage, { CaseHead } from '../../components/CasePage';

export default function Page() {
  return <CasePage slug="forgetask" />;
}

export const Head = () => <CaseHead slug="forgetask" />;
