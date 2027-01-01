window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3501", {
  opcode: "OP_3501",
  guessedName: "CMSG_SPLIT_ITEM",
  parse(bytes) {
    return {
      title: "CMSG_SPLIT_ITEM [3501 / 0x0DAD] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_SPLIT_ITEM"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
