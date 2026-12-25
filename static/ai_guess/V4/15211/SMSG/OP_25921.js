window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_25921", {
  opcode: "OP_25921",
  parse(bytes) {
    return {
      title: "SMSG_PONG / HEARTBEAT_ACK [25921 / 0x6541] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: bytes.length > 0 ? [["State / Flag (Uint8)", `${bytes[0]}`]] : [["Payload", "Empty (0 bytes)"]]
    };
  }
});