window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_160", {
  opcode: "OP_160",
  guessedName: "SMSG_ARENA_TEAM_STATS",
  parse(bytes) {
    return {
      title: "SMSG_ARENA_TEAM_STATS [160 / 0x00A0] (V5 / Build 16057 - RE CFG_SIG)",
      consumed: `0 / ${bytes.length} bytes`,
      fields: [["Opcode Name", "SMSG_ARENA_TEAM_STATS"], ["Source", "RE (CFG_SIG)"]]
    };
  }
});
