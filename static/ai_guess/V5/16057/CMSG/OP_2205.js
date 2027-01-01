window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2205", {
  opcode: "OP_2205",
  guessedName: "CMSG_REPAIR_ITEM",
  parse(bytes) {
    return {
      title: "CMSG_REPAIR_ITEM [2205 / 0x089D] (V5 / Build 16057 - RE UNIQUE_STRING)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_REPAIR_ITEM"], ["Source", "RE (UNIQUE_STRING)"]]
    };
  }
});
