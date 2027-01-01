window.WPP_AI_GUESS.register("V5", "17658", "SMSG", "OP_3142", {
  opcode: "OP_3142",
  guessedName: "SMSG_PONG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Ping", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_PONG [3142 / 0x0C46] (V5 / Build 17658 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
