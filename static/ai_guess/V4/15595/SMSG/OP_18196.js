window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_18196", {
  opcode: "OP_18196",
  guessedName: "SMSG_OPEN_CONTAINER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["ItemGUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_OPEN_CONTAINER [18196 / 0x4714] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
