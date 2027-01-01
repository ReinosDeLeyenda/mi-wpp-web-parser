window.WPP_AI_GUESS.register("V5", "17538", "SMSG", "OP_93", {
  opcode: "OP_93",
  guessedName: "SMSG_PONG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Ping", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PONG [93 / 0x005D] (V5 / Build 17538 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
