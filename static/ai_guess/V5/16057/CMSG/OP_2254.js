window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2254", {
  opcode: "OP_2254",
  guessedName: "CMSG_GUILD_BANK_SWAP_ITEMS",
  parse(bytes) {
    return {
      title: "CMSG_GUILD_BANK_SWAP_ITEMS [2254 / 0x08CE] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "CMSG_GUILD_BANK_SWAP_ITEMS"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
