window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_11763", {
  opcode: "OP_11763",
  parse(bytes) {
    if (bytes.length < 1) return null;
    return {
      title: "CMSG_LOADING_SCREEN_NOTIFY [11763 / 0x2DF3] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["State (Uint8)", `${bytes[0]}`]
      ]
    };
  }
});