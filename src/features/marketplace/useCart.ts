import { useState, useEffect } from 'react'
import type { CartItem } from '../../components/CartDrawer'

const CART_STORAGE_KEY = 'marketspace_cart'

/**
 * Keeps the shopping cart in React state and saves it in the browser.
 */
export function useCart() {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') {
      return []
    }

    try {
      const storedCart = localStorage.getItem(CART_STORAGE_KEY)

      if (!storedCart) {
        return []
      }

      return JSON.parse(storedCart)
    } catch {
      // If the saved data cannot be read, start with an empty cart.
      return []
    }
  })

  const [isCartOpen, setIsCartOpen] = useState(false)

  // Save the cart whenever its contents change.
  useEffect(() => {
    try {
      const cartAsText = JSON.stringify(cartItems)
      localStorage.setItem(CART_STORAGE_KEY, cartAsText)
    } catch {
      // The cart can still work for this session if browser storage is unavailable.
    }
  }, [cartItems])

  /**
   * Adds a new item, or increases the quantity when it is already in the cart.
   */
  const addToCart = (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
    setCartItems((previousItems) => {
      let itemAlreadyInCart = false

      for (const cartItem of previousItems) {
        if (cartItem.id === item.id) {
          itemAlreadyInCart = true
          break
        }
      }

      const quantityToAdd = item.quantity || 1

      if (itemAlreadyInCart) {
        const updatedItems: CartItem[] = []

        for (const cartItem of previousItems) {
          if (cartItem.id === item.id) {
            updatedItems.push({
              ...cartItem,
              quantity: cartItem.quantity + quantityToAdd,
            })
          } else {
            updatedItems.push(cartItem)
          }
        }

        return updatedItems
      }

      const newItem: CartItem = {
        ...item,
        quantity: quantityToAdd,
      }

      return [...previousItems, newItem]
    })

    setIsCartOpen(true)
  }

  /**
   * Changes an item's quantity. A quantity of zero or less removes the item.
   */
  const updateQuantity = (id: number | string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id)
      return
    }

    setCartItems((previousItems) => {
      const updatedItems: CartItem[] = []

      for (const cartItem of previousItems) {
        if (cartItem.id === id) {
          updatedItems.push({
            ...cartItem,
            quantity: quantity,
          })
        } else {
          updatedItems.push(cartItem)
        }
      }

      return updatedItems
    })
  }

  /** Removes one item from the cart. */
  const removeFromCart = (id: number | string) => {
    setCartItems((previousItems) => {
      const remainingItems: CartItem[] = []

      for (const cartItem of previousItems) {
        if (cartItem.id !== id) {
          remainingItems.push(cartItem)
        }
      }

      return remainingItems
    })
  }

  /** Removes every item from the cart. */
  const clearCart = () => {
    setCartItems([])
  }

  // Count the total number of individual items, including quantities.
  let totalCount = 0
  for (const cartItem of cartItems) {
    totalCount += cartItem.quantity
  }

  return {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalCount,
  }
}
