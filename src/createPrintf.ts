import {
  boolean,
} from './boolean';
import {
  tokenize,
} from './tokenize';
import type {
  Token,
  PlaceholderToken,
  Flag,
} from './types';

type FormatUnboundExpression = (
  subject: string,
  token: PlaceholderToken,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- intentional per @gajus
  boundValues: any[],
) => string;

const formatDefaultUnboundExpression = (
  _subject: string,
  token: PlaceholderToken,
): string => {
  return token.placeholder;
};

type Configuration = {
  formatUnboundExpression: FormatUnboundExpression,
};

type Printf = (subject: string, ...boundValues: any[]) => string;

export const createPrintf = (configuration?: Configuration): Printf => {
  // eslint-disable-next-line unicorn/consistent-function-scoping -- intentional per @gajus
  const padValue = (value: string, width: number, flag: Flag | null): string => {
    if (flag === '-') {
      return value.padEnd(width, ' ');
    } else if (flag === '-+') {
      return ((Number(value) >= 0 ? '+' : '') + value).padEnd(width, ' ');
    } else if (flag === '+') {
      return ((Number(value) >= 0 ? '+' : '') + value).padStart(width, ' ');
    } else if (flag === '0') {
      return value.padStart(width, '0');
    } else {
      return value.padStart(width, ' ');
    }
  };

  const formatUnboundExpression = configuration?.formatUnboundExpression ?? formatDefaultUnboundExpression;

  const cache: Record<string, Token[]> = {};

  // eslint-disable-next-line complexity
  return (subject, ...boundValues) => {
    let tokens = cache[subject];

    if (!tokens) {
      tokens = cache[subject] = tokenize(subject);
    }

    let result = '';

    for (const token of tokens) {
      if (token.type === 'literal') {
        result += token.literal;
      } else {
        let boundValue = boundValues[token.position];

        if (boundValue === undefined) {
          result += formatUnboundExpression(
            subject,
            token,
            boundValues,
          );
        } else if (token.conversion === 'b') {
          result += boolean(boundValue) ? 'true' : 'false';
        } else if (token.conversion === 'B') {
          result += boolean(boundValue) ? 'TRUE' : 'FALSE';
        } else if (token.conversion === 'c' || token.conversion === 'C') {
          if (Number.isInteger(boundValue) && boundValue >= 0 && boundValue <= 0x10FFFF) {
            boundValue = String.fromCodePoint(boundValue);
          }

          result += token.conversion === 'c' ? boundValue : String(boundValue).toUpperCase();
        } else if (token.conversion === 'i' || token.conversion === 'd') {
          boundValue = String(Math.trunc(boundValue));

          if (token.width !== null) {
            boundValue = padValue(
              boundValue,
              token.width,
              token.flag,
            );
          }

          result += boundValue;
        } else if (token.conversion === 'e') {
          result += Number(
            boundValue,
          )
            .toExponential();
        } else if (token.conversion === 'E') {
          result += Number(
            boundValue,
          )
            .toExponential()
            .toUpperCase();
        } else if (token.conversion === 'f') {
          if (token.precision !== null) {
            boundValue = Number(boundValue).toFixed(token.precision);
          }

          if (token.width !== null) {
            boundValue = padValue(
              String(boundValue),
              token.width,
              token.flag,
            );
          }

          result += boundValue;
        } else if (token.conversion === 'o') {
          result += (Number.parseInt(String(boundValue), 10) >>> 0).toString(8);
        } else if (token.conversion === 's') {
          if (token.width !== null) {
            boundValue = padValue(
              String(boundValue),
              token.width,
              token.flag,
            );
          }

          result += boundValue;
        } else if (token.conversion === 'S') {
          if (token.width !== null) {
            boundValue = padValue(
              String(boundValue),
              token.width,
              token.flag,
            );
          }

          result += String(boundValue).toUpperCase();
        } else if (token.conversion === 'u') {
          result += Number.parseInt(String(boundValue), 10) >>> 0;
        } else if (token.conversion === 'x') {
          boundValue = (Number.parseInt(String(boundValue), 10) >>> 0).toString(16);

          if (token.width !== null) {
            boundValue = padValue(
              String(boundValue),
              token.width,
              token.flag,
            );
          }

          result += boundValue;
        } else {
          throw new Error('Unknown format specifier.');
        }
      }
    }

    return result;
  };
};
