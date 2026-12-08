/**
 * © Copyright IBM Corporation 2026. All Rights Reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import {
  CloudantV1,
  PagerType,
  Pagination,
  Pager,
  Stream,
} from '@ibm-cloud/cloudant';
import { Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

// Initialize service
const client: CloudantV1 = CloudantV1.newInstance({});

// Setup params
const paginationParams: CloudantV1.PostIndexInfoParams = {
  db: 'products', // Required: the database name.
  limit: 5, // Optional: limit parameter sets the page size as a number of design documents. Default and max is 200.
};

// Create pagination
// pagination can be reused without side-effects as a factory for async iterables, streams or pagers
const pagination: Pagination<CloudantV1.IndexInfoResult> =
  Pagination.newPagination(
    client, // Required: the Cloudant service client instance.
    PagerType.POST_INDEX_INFO, // Required: Pager type
    paginationParams // Required: pagination configuration params are fixed at pagination creation time
  );

// Note: each page contains a single IndexInfoResult row.
// The IndexInfoResult has the view and search index information for
// up to 5 design documents (the limit param) in that page.

// Option: iterate pages with for await...of statement
(async () => {
  for await (const page of pagination.pages()) {
    // Do something with page
  }
})();
// Note: Alternatively to for await....of the iterator protocol functions and properties, like
// `next()`, `done`, value`, can be used on the iterator returned from pages().
// As `next()` returns with a Promise, use `await` or `.then()` on it.

// Option: stream pages
const pageStream: Stream<ReadonlyArray<CloudantV1.IndexInfoResult>> =
  pagination.pageStream(); // a new stream of the pages
const destinationPageStream = new Writable({
  objectMode: true,
  write(page: Array<CloudantV1.IndexInfoResult>, _, callback) {
    // Do something with page
    callback();
  },
});
(async () => {
  await pipeline(pageStream, destinationPageStream)
    .then(() => {
      console.log('Page stream is done');
    })
    .catch((err) => {
      console.log(err);
    });
})();

// Option: iterate rows with for await...of statement
(async () => {
  for await (const row of pagination.rows()) {
    // Do something with row
    // Get information about all search indexes
    const searchIndexes: Array<CloudantV1.SearchIndexInformation> =
      row.searchIndexes;
    // Get information about all view indexes
    const viewIndexes: Array<CloudantV1.ViewIndexInformation> = row.viewIndexes;
  }
})();
// Note: Alternatively to for await....of the iterator protocol functions and properties:
// `next()`, `done`, value`, can be also used on rows().
// As `next(`)` returns with a Promise, make sure using `await` or `.then()` on it.

// Option: stream rows
const rowStream: Stream<CloudantV1.IndexInfoResult> = pagination.rowStream(); // a new stream of the rows
const destinationRowStream = new Writable({
  objectMode: true,
  write(row: CloudantV1.IndexInfoResult, _, callback) {
    // Do something with row
    callback();
  },
});
(async () => {
  await pipeline(rowStream, destinationRowStream)
    .then(() => {
      console.log('Row stream is done');
    })
    .catch((err) => {
      console.log(err);
    });
})();

// Option: use pager next page
// For retrieving one page at a time with a function call.
const pager: Pager<CloudantV1.IndexInfoResult> = pagination.pager();
(async () => {
  if (pager.hasNext()) {
    const page: Array<CloudantV1.IndexInfoResult> = await pager.getNext();
    // Do something with page
  }
})();

// Option: use pager all results
// For retrieving all result rows in a single list
// Note: all result rows may be very large!
// Preferably use streams/iterables instead of getAll for memory efficiency with large result sets.
const allPager: Pager<CloudantV1.IndexInfoResult> = pagination.pager();
(async () => {
  const allRows: Array<CloudantV1.IndexInfoResult> = await allPager.getAll();
  for (const row of allRows) {
    // Do something with row
  }
})();
