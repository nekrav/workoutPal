import React from 'react';
import {Image} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {BrandMark} from '../src/components/BrandMark';

it('renders the approved Daily Spark mark without duplicating the accessible brand name', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<BrandMark />);
  });
  const image = tree.root.findByType(Image);
  expect(image.props.source).toEqual(
    require('../src/assets/brand/daily-spark.png'),
  );
  expect(image.props.resizeMode).toBe('contain');
  expect(image.props.accessible).toBe(false);
  expect(image.props.importantForAccessibility).toBe('no');
});

it('supports a larger launch treatment without changing the approved asset', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<BrandMark size={144} />);
  });
  const image = tree.root.findByType(Image);
  expect(image.props.source).toEqual(
    require('../src/assets/brand/daily-spark.png'),
  );
  expect(image.props.style).toEqual(
    expect.arrayContaining([
      expect.objectContaining({width: 144, height: 144}),
    ]),
  );
});
