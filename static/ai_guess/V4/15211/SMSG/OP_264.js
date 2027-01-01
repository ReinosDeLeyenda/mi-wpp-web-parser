window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_264", {
  opcode: "OP_264",
  guessedName: "SMSG_PONG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Ping", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PONG [264 / 0x0108] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
