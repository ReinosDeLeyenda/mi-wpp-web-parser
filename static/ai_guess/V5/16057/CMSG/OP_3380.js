window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3380", {
  opcode: "OP_3380",
  guessedName: "CMSG_AUTO_STORE_BAG_ITEM",
  parse(bytes) {
    return {
      title: "CMSG_AUTO_STORE_BAG_ITEM [3380 / 0x0D34] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_AUTO_STORE_BAG_ITEM"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
