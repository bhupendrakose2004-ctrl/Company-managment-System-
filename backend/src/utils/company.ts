import { env } from '../config/env';

export function getCompanyDetails() {
  return {
    legalName: env.COMPANY_NAME,
    unitName: env.COMPANY_UNIT_NAME,
    cin: env.COMPANY_CIN,
    pan: env.COMPANY_PAN,
    tan: env.COMPANY_TAN,
    dpiitCertificateNo: env.COMPANY_DPIIT_NO,
    dpiitValidUpto: env.COMPANY_DPIIT_VALID_UPTO,
    incorporationDate: env.COMPANY_INCORPORATION_DATE,
    udyamClassification: env.COMPANY_UDYAM_TYPE,
    industrySector: env.COMPANY_INDUSTRY,
    officialAddress: env.COMPANY_ADDRESS,
    officialPhone: env.COMPANY_PHONE,
    officialEmail: env.COMPANY_EMAIL,
  };
}
