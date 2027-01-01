window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_21670", {
  opcode: "OP_21670",
  guessedName: "SMSG_LF_GUILD_COMMAND_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk Byte", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_LF_GUILD_COMMAND_RESULT [21670 / 0x54A6] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
