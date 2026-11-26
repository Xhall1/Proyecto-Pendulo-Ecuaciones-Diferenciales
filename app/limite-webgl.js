"use client";

import { Component } from "react";

export default class LimiteWebGL extends Component {
  state = { error: false };

  static getDerivedStateFromError() {
    return { error: true };
  }

  componentDidCatch(error) {
    console.warn("La escena 3D no pudo iniciarse.", error);
  }

  render() {
    return this.state.error ? this.props.alternativa : this.props.children;
  }
}
