window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_1491", {
  opcode: "OP_1491",
  guessedName: "CMSG_DUNGEON_FINDER_GET_SYSTEM_INFO",
  parse(bytes) {
    return {
      title: "CMSG_DUNGEON_FINDER_GET_SYSTEM_INFO [1491 / 0x05D3] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_DUNGEON_FINDER_GET_SYSTEM_INFO"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
