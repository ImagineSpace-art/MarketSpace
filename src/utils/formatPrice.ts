export function formatZMWPrice(
  price: string | number | undefined | null,
): string {
  // If no price was supplied, display zero.
  if (price === undefined || price === null || price === '') {
    return 'ZMW 0'
  }

  // Convert the supplied value to text and remove spaces at the beginning and end.
  const originalPriceText = String(price).trim()

  // Remove currency labels, symbols and thousands separators.
  const priceWithoutCurrency = originalPriceText
    .replace(/^(ZMW|K|\$|EUR|€|\s)+/i, '')
    .replace(/,/g, '')
    .trim()

  // Convert the cleaned text into a number.
  const numericPrice = parseFloat(priceWithoutCurrency)

  // If the text is not a valid number, keep the original text.
  if (isNaN(numericPrice)) {
    if (originalPriceText.startsWith('ZMW')) {
      return originalPriceText
    }

    return `ZMW ${originalPriceText}`
  }

  // Add thousand separators and the Zambian Kwacha currency label.
  const formattedPrice = numericPrice.toLocaleString('en-US')

  return `ZMW ${formattedPrice}`
}
