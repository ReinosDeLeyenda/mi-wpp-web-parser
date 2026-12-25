window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_UPDATE_OBJECT", {
  opcode: "SMSG_UPDATE_OBJECT",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU16, readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;

    // Si el buffer viene crudo desde /api/packet-raw-hex con el opcode 0x08F7 (F7 08) al inicio, saltarlo
    let baseOff = 0;
    if (bytes[0] === 0xF7 && bytes[1] === 0x08) {
      baseOff = (bytes[2] === 0x00 && bytes[3] === 0x00) ? 4 : 2;
    }
    const buf = baseOff > 0 ? bytes.slice(baseOff) : bytes;
    if (buf.length < 10) return null;

    const mapId = readU16(buf, 0);
    const blockCount = readU32(buf, 2);
    const footerU32 = readU32(buf, buf.length - 4);
    const tailHex = Array.from(buf.slice(buf.length - 4)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");

    const fields = [
      ["Map ID", `${mapId}`],
      ["Update Blocks Count", `${blockCount}`]
    ];

    let off = 6;
    const typeNames = ["Values", "Movement", "CreateObject1", "CreateObject2", "DestroyObjects", "OutOfRangeObjects"];
    if (off < buf.length - 4) {
      const firstType = buf[off++];
      fields.push(["Block [0] UpdateType", `${typeNames[firstType] || firstType} (${firstType})`]);
      if (firstType === 4 && off + 4 <= buf.length - 4) {
        const dCount = readU32(buf, off); off += 4;
        fields.push(["Destroy Objects Count", `${dCount}`]);
        const dg = readPackedGuid(buf, off);
        if (dg) fields.push(["Destroy [0] GUID", dg.formatted]);
      } else if (firstType === 0) {
        const pg = readPackedGuid(buf, off);
        if (pg) fields.push(["Block [0] GUID", pg.formatted]);
      }
    }

    fields.push(["Trailing Footer Uint32 (Bytes remaining: 4)", `${footerU32} (0x${footerU32.toString(16).toUpperCase().padStart(8, "0")} | ${tailHex})`]);

    return {
      title: "SMSG_UPDATE_OBJECT (V5 / Build 16057)",
      consumed: `${buf.length} / ${buf.length} bytes`,
      fields
    };
  }
});
