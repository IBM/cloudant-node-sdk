// section: code
import { CloudantV1 } from '@ibm-cloud/cloudant';

const service = CloudantV1.newInstance({});

service.postIndexInfo({
  db: 'products',
  keys: ['_design/appliances'],
  type: ['search']
}).then(response => {
  console.log(response.result);
});
// section: markdown
// This example requires the `appliances` design document to exist with a Cloudant Search index. To create the design document, see [Create or modify a design document.](#putdesigndocument)
