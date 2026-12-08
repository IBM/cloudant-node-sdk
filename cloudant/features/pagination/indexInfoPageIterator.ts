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

import { IndexInfoResult, PostIndexInfoParams, Response } from '../../v1';
import { BasePageIterator } from './basePageIterator';

/**
 * Index info pages are always a single IndexInfoResult item.
 * The bookmark from a result is the startKey of the next request.
 * The limit governs the number of design documents in each result.
 */
export class IndexInfoPageIterator extends BasePageIterator<
  PostIndexInfoParams,
  IndexInfoResult,
  IndexInfoResult
> {
  protected override getItems(result: IndexInfoResult): Array<IndexInfoResult> {
    return [result];
  }

  // A missing or empty bookmark means this is the last page
  protected override getHasNextFrom(result: IndexInfoResult): boolean {
    return Boolean(result.bookmark);
  }

  protected setNextPageParams(result: IndexInfoResult): void {
    this.nextPageParams.startKey = result.bookmark;
    // skip is only applicable to the first request
    if (this.nextPageParams.skip) {
      delete this.nextPageParams.skip;
    }
  }

  protected nextRequestFunction(): (
    params: PostIndexInfoParams
  ) => Promise<Response<IndexInfoResult>> {
    return this.client.postIndexInfo;
  }

  protected override validate(params: PostIndexInfoParams): void {
    super.validate(params);
    this.validateParamsAbsent(params, ['keys', 'key']);
  }

  protected override getValidateParamsAbsentErrorMessage(paramName) {
    let errorMsg = super.getValidateParamsAbsentErrorMessage(paramName);
    if (paramName === 'key') {
      errorMsg = `${errorMsg} No need to paginate as 'key' returns a single result for an ID.`;
    }
    return errorMsg;
  }
}
